export const globalErrorHandler = (error, _req, res, _next) => {
    const message = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ success: false, message, error: message });
};
