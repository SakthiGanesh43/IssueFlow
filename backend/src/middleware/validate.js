const { BadRequestError } = require('../utils/errors');

function validateRequest(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new BadRequestError('Validation failed', details));
    }
    req.validatedBody = result.data;
    return next();
  };
}

module.exports = { validateRequest };
