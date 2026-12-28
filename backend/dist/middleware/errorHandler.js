"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
function errorHandler(err, _req, res, _next) {
    console.error('[HTTP Error]', err);
    res.status(500).json({
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred.',
    });
}
