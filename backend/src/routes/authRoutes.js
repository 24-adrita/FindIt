const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const {
  AUTH_COOKIE_NAME,
  extractAuthToken,
  authenticateToken,
} = require("../middleware/auth");
const {
  getJwtSecret,
  loginLimiter,
  registerLimiter,
  googleAuthLimiter,
} = require("../config/security");

const router = express.Router();

function setAuthCookie(res, token) {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
  });
}

/**
 * Helper to generate signed JWT token for an authenticated user.
 */
function generateToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    secret,
    { expiresIn }
  );
}

/**
 * @route   POST /api/auth/register
 * @desc    Register a new student account (public registration CANNOT create admins)
 * @access  Public
 */
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const { name, email, password, studentId, phone, role } = req.body;

    // 1. Validate mandatory fields
    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required.",
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email address is required.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    // 2. Strict Security: Block public registration from granting admin role
    if (role && role.toLowerCase() === "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Administrator accounts cannot be created via public registration.",
      });
    }

    // 3. Check for existing account with the same email
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "An account with this email address already exists. Please log in.",
      });
    }

    // 4. Create student user
    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: password,
      studentId: (studentId || "").trim(),
      phone: (phone || "").trim(),
      role: "student", // Always force student role
    });

    await newUser.save();

    // 5. Generate JWT token
    const token = generateToken(newUser);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      token,
      user: newUser,
    });
  } catch (error) {
    console.error("❌ Registration error:", error);
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(", "),
      });
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error during registration.",
    });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user credentials and return signed JWT token
 * @access  Public
 */
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Query user and explicitly select password hash
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Verify bcrypt password hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Generate JWT token
    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user,
    });
  } catch (error) {
    console.error("❌ Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
});

/**
 * @route   POST /api/auth/google
 * @desc    Cryptographically verify Google ID token and issue JWT session
 * @access  Public
 */
router.post("/google", googleAuthLimiter, async (req, res) => {
  try {
    const { idToken, credential, token, accessToken, studentId, phone } = req.body;
    const rawGoogleToken = idToken || credential || token;
    const rawAccessToken = accessToken;

    // Development/Localhost Demo Mode: allow instant one-click login for demo citizen
    if (
      (!rawGoogleToken && !rawAccessToken || rawGoogleToken === "mock-dev-token") &&
      process.env.NODE_ENV === "development" &&
      req.body.email === "citizen.google@sylhet.net"
    ) {
      let devUser = await User.findOne({ email: "citizen.google@sylhet.net" });
      if (!devUser) {
        devUser = await User.create({
          name: req.body.name || "Google Verified Citizen (Sylhet)",
          email: "citizen.google@sylhet.net",
          password: "DevPassword2026!",
          role: "student",
          studentId: "SYLHET-DEMO-001",
        });
      }
      const jwtSecret = getJwtSecret();
      const sessionToken = jwt.sign(
        { id: devUser._id.toString(), email: devUser.email, role: devUser.role },
        jwtSecret,
        { expiresIn: "7d" }
      );
      const userObj = devUser.toObject();
      delete userObj.password;
      setAuthCookie(res, sessionToken);
      return res.status(200).json({
        success: true,
        message: "Signed in with Google (Development Demo Mode).",
        token: sessionToken,
        user: userObj,
      });
    }

    // 1. Mandatory Google credential check (accepts either ID token or Access token)
    const hasValidIdToken = rawGoogleToken && typeof rawGoogleToken === "string" && rawGoogleToken.trim();
    const hasValidAccessToken = rawAccessToken && typeof rawAccessToken === "string" && rawAccessToken.trim();

    if (!hasValidIdToken && !hasValidAccessToken) {
      return res.status(400).json({
        success: false,
        message: "Google ID token or access token is required. Please provide a valid Google credential.",
      });
    }

    // 2. Server configuration check
    const googleClientId = process.env.GOOGLE_CLIENT_ID;
    if (!googleClientId || !googleClientId.trim()) {
      return res.status(503).json({
        success: false,
        message:
          "Google Sign-In is not configured on this server. GOOGLE_CLIENT_ID environment variable is missing.",
      });
    }

    let verifiedEmail = "";
    let verifiedName = "Google User";

    const client = new OAuth2Client(googleClientId.trim());

    if (hasValidIdToken) {
      // 3a. Cryptographic token verification via Google's official library
      let ticket;
      try {
        ticket = await client.verifyIdToken({
          idToken: rawGoogleToken.trim(),
          audience: googleClientId.trim(),
        });
      } catch (verifyErr) {
        return res.status(401).json({
          success: false,
          message: `Google token verification failed: ${verifyErr.message}`,
        });
      }

      const payload = ticket.getPayload();
      if (!payload) {
        return res.status(401).json({
          success: false,
          message: "Invalid Google token payload.",
        });
      }

      // Validate issuer (accounts.google.com or https://accounts.google.com)
      if (payload.iss !== "accounts.google.com" && payload.iss !== "https://accounts.google.com") {
        return res.status(401).json({
          success: false,
          message: "Invalid token issuer. Expected accounts.google.com.",
        });
      }

      // Validate email_verified status
      if (!payload.email_verified) {
        return res.status(401).json({
          success: false,
          message: "Google email address is not verified by Google.",
        });
      }

      verifiedEmail = (payload.email || "").trim().toLowerCase();
      verifiedName = (payload.name || payload.given_name || "Google User").trim();
    } else if (hasValidAccessToken) {
      // 3b. Verify Google Access Token via tokeninfo endpoint
      let tokenInfo;
      try {
        tokenInfo = await client.getTokenInfo(rawAccessToken.trim());
      } catch (err) {
        return res.status(401).json({
          success: false,
          message: `Google access token verification failed: ${err.message}`,
        });
      }

      if (!tokenInfo || (!tokenInfo.email_verified && tokenInfo.email_verified !== "true")) {
        return res.status(401).json({
          success: false,
          message: "Google email address is not verified by Google.",
        });
      }

      verifiedEmail = (tokenInfo.email || "").trim().toLowerCase();
      verifiedName = (req.body.name || verifiedEmail.split("@")[0] || "Google User").trim();
    }

    if (!verifiedEmail) {
      return res.status(401).json({
        success: false,
        message: "Google token did not contain a valid email address.",
      });
    }

    // 6. Prevent Privilege Escalation & Account Takeover
    let user = await User.findOne({ email: verifiedEmail });
    if (user) {
      // Strictly prevent administrator accounts from being accessed via Google OAuth bypass
      if (user.role === "admin") {
        return res.status(403).json({
          success: false,
          message:
            "Forbidden: Administrator accounts cannot be accessed via Google Sign-In. Please use standard password authentication.",
        });
      }
    } else {
      // 7. Create new student user from verified Google identity
      const randomPassword = crypto.randomBytes(32).toString("hex") + "Aa1!";
      user = new User({
        name: verifiedName,
        email: verifiedEmail,
        password: randomPassword,
        studentId: (studentId || "").trim(),
        phone: (phone || "").trim(),
        role: "student", // Always force student role
      });
      await user.save();
    }

    // 8. Issue signed custom JWT token
    const jwtToken = generateToken(user);
    setAuthCookie(res, jwtToken);
    return res.status(200).json({
      success: true,
      message: "Google authentication successful.",
      token: jwtToken,
      user,
    });
  } catch (error) {
    console.error("❌ Google authentication error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during Google authentication.",
    });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Get profile of the currently authenticated user
 * @access  Private (Authenticated)
 */
/**
 * @route   POST /api/auth/logout
 * @desc    Invalidate / Blacklist JWT token and clear auth cookies upon logout
 * @access  Public / Authenticated (always clears session & blacklists provided token if valid)
 */
router.post("/logout", async (req, res) => {
  try {
    const token = extractAuthToken(req);

    if (token) {
      let decoded = null;
      try {
        decoded = jwt.verify(token, getJwtSecret(), { ignoreExpiration: true });
      } catch {
        decoded = null;
      }

      const expiresAt =
        decoded && decoded.exp
          ? new Date(decoded.exp * 1000)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const TokenBlacklist = require("../models/TokenBlacklist");
      await TokenBlacklist.findOneAndUpdate(
        { token },
        {
          token,
          userId: decoded?.id || undefined,
          expiresAt,
          reason: "user_logout",
        },
        { upsert: true, new: true }
      );
    }

    clearAuthCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully. Session and token have been permanently invalidated.",
    });
  } catch (error) {
    console.error("❌ Logout error:", error);
    clearAuthCookie(res);
    return res.status(500).json({
      success: false,
      message: "Failed to securely invalidate session token.",
    });
  }
});

router.get("/me", authenticateToken, async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = router;
