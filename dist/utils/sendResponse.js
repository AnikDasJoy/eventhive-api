export const sendResponse = (res, statusCode, success, message, data, error) => res.status(statusCode).json({
    success,
    message,
    ...(data !== undefined ? { data } : {}),
    ...(error !== undefined ? { error } : {}),
});
