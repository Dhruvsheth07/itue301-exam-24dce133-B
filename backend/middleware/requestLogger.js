/**
 * Global HTTP request logger middleware.
 * Logs "[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]" after response finishes.
 */
function requestLogger(req, res, next) {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Math.round(Number(process.hrtime.bigint() - startTime) / 1e6);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs} ms]`);
  });

  next();
}

module.exports = requestLogger;
