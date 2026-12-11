function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportToCSV({ issues, projects, users, filename }) {
  const headers = [
    'Issue Key',
    'Project',
    'Title',
    'Type',
    'Status',
    'Priority',
    'Severity',
    'Assignee',
    'Start Date',
    'Due Date',
    'Created At',
  ];

  const rows = issues.map((issue) => {
    const proj = projects.find((p) => p.id === issue.projectId);
    const assignee = users.find((u) => u.id === issue.assigneeId);
    return [
      issue.issueKey,
      proj ? `${proj.key} - ${proj.name}` : '',
      issue.title,
      issue.type,
      issue.status,
      issue.priority,
      issue.severity,
      assignee ? assignee.name : 'Unassigned',
      issue.startDate || '',
      issue.dueDate || '',
      issue.createdAt ? new Date(issue.createdAt).toISOString().slice(0, 10) : '',
    ]
      .map(csvEscape)
      .join(',');
  });

  const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `issueflow-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function pdfEscape(str) {
  return String(str ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text, maxChars = 92) {
  const words = String(text ?? '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Generates a clean, multi-page PDF 1.4 document with Helvetica typography
 * and downloads it directly without external dependencies.
 */
export function exportReportToPDF({
  title = 'IssueFlow Analytics Report',
  generatedAt,
  appliedFiltersText,
  kpis = [],
  prioritySummary = [],
  statusSummary = [],
  issues = [],
  projects = [],
  users = [],
  filename,
}) {
  const lines = [];
  const push = (text, style = 'normal') => lines.push({ text, style });

  push(title, 'h1');
  push(`Generated: ${generatedAt}`, 'meta');
  for (const fl of wrapText(`Applied Filters: ${appliedFiltersText || 'None (All Authorized Data)'}`, 90)) {
    push(fl, 'meta');
  }
  push('', 'space');

  push('KPI SUMMARY', 'h2');
  for (const k of kpis) {
    push(`- ${k.label}: ${k.value}`, 'normal');
  }
  push('', 'space');

  push('PRIORITY BREAKDOWN', 'h2');
  push(
    prioritySummary.map((p) => `${p.name}: ${p.count}`).join('   |   '),
    'normal'
  );
  push('', 'space');

  push('STATUS BREAKDOWN', 'h2');
  push(
    statusSummary.map((s) => `${s.name}: ${s.count}`).join('   |   '),
    'normal'
  );
  push('', 'space');

  push(`FILTERED ISSUES (${issues.length})`, 'h2');
  if (issues.length === 0) {
    push('No issues match the currently applied filters.', 'normal');
  } else {
    for (const issue of issues) {
      const proj = projects.find((p) => p.id === issue.projectId);
      const assignee = users.find((u) => u.id === issue.assigneeId);
      const header = `${issue.issueKey} [${proj?.key || 'PROJ'}] | ${issue.status} | ${issue.priority} | ${assignee?.name || 'Unassigned'} | Due: ${issue.dueDate || 'Not set'}`;
      push(header, 'bold');
      for (const tl of wrapText(`  ${issue.title}`, 90)) {
        push(tl, 'normal');
      }
    }
  }

  // Paginate lines (approx 46 lines per US Letter page)
  const pages = [];
  let pageCmds = [];
  let y = 745;

  const flushPage = () => {
    if (pageCmds.length > 0) {
      pages.push(pageCmds.join('\n'));
      pageCmds = [];
    }
    y = 745;
  };

  for (const item of lines) {
    const step = item.style === 'h1' ? 24 : item.style === 'h2' ? 18 : item.style === 'space' ? 10 : 14;
    if (y - step < 52) {
      flushPage();
    }
    if (item.style !== 'space') {
      const font = item.style === 'h1' || item.style === 'h2' || item.style === 'bold' ? 'F2' : 'F1';
      const size = item.style === 'h1' ? 16 : item.style === 'h2' ? 11 : item.style === 'meta' ? 9 : 10;
      pageCmds.push(`BT /${font} ${size} Tf 48 ${y} Td (${pdfEscape(item.text)}) Tj ET`);
    }
    y -= step;
  }
  flushPage();
  if (pages.length === 0) {
    pages.push('BT /F1 12 Tf 48 740 Td (IssueFlow Report) Tj ET');
  }

  // Build PDF object table
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const pagesId = addObj(''); // placeholder

  const pageIds = [];
  for (const content of pages) {
    const contentId = addObj(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `issueflow-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
