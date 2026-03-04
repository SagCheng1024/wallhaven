const logger = require('electron-log')
const path = require('path')

const LOG_LEVELS = ['error', 'warn', 'info', 'debug']

/**
 * Normalize logger level.
 * @param {String} level Target log level string.
 * @returns {('error'|'warn'|'info'|'debug')} Normalized level.
 */
function normalizeLogLevel (level) {
  const normalized = String(level || '').toLowerCase()
  return LOG_LEVELS.includes(normalized) ? normalized : 'info'
}

/**
 * Apply log level to file and console transports.
 * @param {String} level Target log level.
 * @returns {('error'|'warn'|'info'|'debug')} Applied level.
 */
function setLogLevel (level) {
  const nextLevel = normalizeLogLevel(level)
  logger.transports.file.level = nextLevel
  logger.transports.console.level = nextLevel
  return nextLevel
}

setLogLevel('debug')
logger.transports.file.maxSize = 1002430 // 10M
logger.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}]{scope} {text}'
logger.transports.console.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}]{scope} {text}'

logger.transports.file.resolvePath = () => {
    let date = new Date()
    date = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate()
    let fileName = `${date}.log`
    return path.join("logs", fileName)
};

logger.normalizeLogLevel = normalizeLogLevel
logger.setLogLevel = setLogLevel
logger.LOG_LEVELS = LOG_LEVELS

module.exports = logger
