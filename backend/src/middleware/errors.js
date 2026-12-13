const PG_ERRORS = {
  23503: [400, 'Referencia inválida'],
  '22P02': [400, 'Dato con formato inválido'],
  22007: [400, 'Fecha inválida'],
  22008: [400, 'Fecha inválida'],
  22001: [400, 'Texto demasiado largo'],
};

export function notFound(_req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

export function errorHandler(err, _req, res, _next) {
  let status = err.status ?? 500;
  let message = err.message;
  if (err.type === 'entity.parse.failed') [status, message] = [400, 'JSON inválido'];
  else if (err.type === 'entity.too.large') [status, message] = [413, 'El contenido es demasiado grande'];
  else if (PG_ERRORS[err.code]) [status, message] = PG_ERRORS[err.code];
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Error interno del servidor' : message });
}
