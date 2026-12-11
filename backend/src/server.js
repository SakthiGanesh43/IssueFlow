const env = require('./config/env');
const app = require('./app');

app.listen(env.port, () => {
  console.log(`IssueFlow API server listening on http://localhost:${env.port}`);
});
