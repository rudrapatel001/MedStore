import crypto from "crypto";
import { env } from "../../config/env.js";
import {
  signupUser,
  loginUser,
  getCurrentUser,
  getGoogleAuthUrl,
  authenticateWithGoogleCode,
} from "./auth.service.js";

function getBaseCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
  };
}

export async function signup(req, res) {
  const { user, token } = await signupUser(req.body);

  res.cookie("token", token, {
    ...getBaseCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(201).json({ success: true, user });
}

export async function login(req, res) {
  const { user, token } = await loginUser(req.body);

  res.cookie("token", token, {
    ...getBaseCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({ success: true, user });
}

export function logout(req, res) {
  res.clearCookie("token", getBaseCookieOptions());
  res.json({ success: true, message: "Logged out successfully." });
}

export async function me(req, res) {
  const user = await getCurrentUser(req.user.userId);
  res.json({ success: true, user });
}

export function googleStart(req, res) {
  const state = crypto.randomBytes(16).toString("hex");

  res.cookie("oauth_state", state, {
    ...getBaseCookieOptions(),
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  const authUrl = getGoogleAuthUrl(state);
  res.redirect(authUrl);
}

export async function googleCallback(req, res) {
  const { code, state, error } = req.query;
  const savedState = req.cookies?.oauth_state;

  res.clearCookie("oauth_state", getBaseCookieOptions());

  if (error || !code || !state || state !== savedState) {
    return res.redirect(`${env.CLIENT_URL}/login?error=google_auth_failed`);
  }

  try {
    const { token } = await authenticateWithGoogleCode(String(code));

    res.cookie("token", token, {
      ...getBaseCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.redirect(`${env.CLIENT_URL}/app/dashboard`);
  } catch (err) {
    console.error("Google OAuth Error:", err);
    return res.redirect(`${env.CLIENT_URL}/login?error=google_auth_failed`);
  }
}
