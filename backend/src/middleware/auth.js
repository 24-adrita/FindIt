const jwt = require("jsonwebtoken");
const User = require("../models/User");
const TokenBlacklist = require("../models/TokenBlacklist");
const { getJwtSecret } = require("../config/security");

const AUTH_COOKIE_NAME = "findit_auth_token";

/**
 * Parses a specific cookie value from the raw Cookie header without requiring cookie-parser.
 */
function parseCookieValue(cookieHeader, name) {
  if (!cookieHeader || typeof cookieHeader !== "string") return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      const val = pair.slice(idx + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

/**
 * Extracts the JWT from Authorization Bearer header or fallback HttpOnly cookie.
 */
function extractAuthToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && bearer !== "null" && bearer !== "undefined") {
      return bearer;
    }
  }
  return parseCookieValue(req.headers.cookie, AUTH_COOKIE_NAME);
}

/**
 * Middleware: Authenticates JWT token from Authorization header (Bearer <token>)
 * or HttpOnly auth cookie.
 * Verifies token signature, expiration, checks blacklist (revocation),
 * and ensures user account still exists in MongoDB.
 */
async function authenticateToken(req, res, next) {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please provide a valid Bearer token or session cookie.",
      });
    }

    // Check if token has been revoked / logged out
    const isBlacklisted = await TokenBlacklist.exists({ token });
    if (isBlacklisted) {
      return res.status(401).json({
        success: false,
        message: "Token has been revoked. Please log in again.",
      });
    }

    let secret;
    try {
      secret = getJwtSecret();
    } catch (configErr) {
      console.error("❌ Authentication verification failed: JWT_SECRET is not configured.");
      return res.status(500).json({
        success: false,
        message: "Server configuration error: Authentication service is unavailable.",
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (jwtErr) {
      if (jwtErr.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Authentication token has expired. Please log in again.",
        });
      }
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token signature.",
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account associated with this token no longer exists.",
      });
    }

    // Attach verified user identity and raw token to request
    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;
    next();
  } catch (error) {
    console.error("❌ Auth middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication verification.",
    });
  }
}

/**
 * Reusable Role-Based Authorization Middleware.
 * Rejects requests if the authenticated user's role is not within allowedRoles.
 *
 * @param {string[]} allowedRoles Array of allowed roles, e.g. ['admin']
 */
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required before role verification.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Requires one of the following roles: [${allowedRoles.join(
          ", "
        )}]. Current role: ${req.user.role}`,
      });
    }

    next();
  };
}

module.exports = {
  AUTH_COOKIE_NAME,
  extractAuthToken,
  authenticateToken,
  requireRole,
};
