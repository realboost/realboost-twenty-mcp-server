/**
 * Logger
 *
 * Structured logging infrastructure with configurable output.
 * Production-ready with support for different log levels and contexts.
 */
/**
 * Console logger implementation
 * Outputs structured JSON logs to console
 */
export class ConsoleLogger {
    serviceName;
    minLevel;
    levelPriority = {
        debug: 0,
        info: 1,
        warn: 2,
        error: 3,
    };
    constructor(serviceName = 'mcp-server', minLevel = 'info') {
        this.serviceName = serviceName;
        this.minLevel = minLevel;
    }
    debug(message, context) {
        this.log('debug', message, context);
    }
    info(message, context) {
        this.log('info', message, context);
    }
    warn(message, context) {
        this.log('warn', message, context);
    }
    error(message, error, context) {
        this.log('error', message, context, error);
    }
    log(level, message, context, error) {
        if (this.levelPriority[level] < this.levelPriority[this.minLevel]) {
            return;
        }
        const entry = {
            level,
            message,
            timestamp: new Date().toISOString(),
            context: {
                service: this.serviceName,
                ...context,
            },
            error,
        };
        // Use appropriate console method
        const output = this.formatLogEntry(entry);
        switch (level) {
            case 'debug':
                console.debug(output);
                break;
            case 'info':
                console.info(output);
                break;
            case 'warn':
                console.warn(output);
                break;
            case 'error':
                console.error(output);
                break;
        }
    }
    formatLogEntry(entry) {
        const { level, message, timestamp, context, error } = entry;
        const logObject = {
            timestamp,
            level,
            message,
            ...context,
        };
        if (error) {
            logObject.error = {
                name: error.name,
                message: error.message,
                stack: error.stack,
            };
        }
        return JSON.stringify(logObject);
    }
}
/**
 * No-op logger for testing
 */
export class NoOpLogger {
    debug() { }
    info() { }
    warn() { }
    error() { }
}
/**
 * Create a logger instance
 */
export function createLogger(serviceName, minLevel) {
    const logLevel = process.env.LOG_LEVEL || minLevel || 'info';
    return new ConsoleLogger(serviceName, logLevel);
}
