export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function notFoundHandler(_req, _res, next) {
  next(new HttpError(404, "Route not found"));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON request body" });
    return;
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({ error: "Image must be 5 MB or smaller" });
    return;
  }

  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    res.status(400).json({ error: "Upload one image using the 'image' field" });
    return;
  }

  if (error.name === "ZodError") {
    res.status(400).json({
      error: "Invalid request",
      details: error.issues.map(({ path, message }) => ({ path: path.join("."), message })),
    });
    return;
  }

  if (error.name === "ValidationError") {
    res.status(400).json({ error: "Invalid resource", details: error.message });
    return;
  }

  if (error.name === "CastError") {
    res.status(400).json({ error: "Invalid resource identifier" });
    return;
  }

  if (error.code === 11000) {
    res.status(409).json({ error: "A resource with that value already exists" });
    return;
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : error.message,
  });
}
