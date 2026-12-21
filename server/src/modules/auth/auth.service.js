import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { prisma } from "../../config/db.js";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { signToken } from "../../utils/jwt.js";

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    storeId: user.storeId,
    store: user.store
      ? {
          id: user.store.id,
          name: user.store.name,
          address: user.store.address,
          phone: user.store.phone,
          expiryAlertDays: user.store.expiryAlertDays,
          plan: user.store.plan,
        }
      : null,
  };
}

export async function signupUser({ storeName, name, email, password }) {
  const trimmedStoreName = storeName?.trim();
  const normalizedEmail = email?.trim().toLowerCase();

  if (!trimmedStoreName || !normalizedEmail || !password) {
    throw new ApiError(400, "Store name, email, and password are required.");
  }

  if (!normalizedEmail.includes("@")) {
    throw new ApiError(400, "Please enter a valid email address.");
  }

  if (password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters long.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      name: name?.trim() || null,
      role: "OWNER",
      store: {
        create: {
          name: trimmedStoreName,
        },
      },
    },
    include: { store: true },
  });

  const token = signToken({
    userId: user.id,
    storeId: user.storeId,
    role: user.role,
  });

  return { user: sanitizeUser(user), token };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email?.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    throw new ApiError(400, "Email and password are required.");
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { store: true },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (!user.passwordHash) {
    throw new ApiError(
      401,
      "This account uses Google Sign-In. Please continue with Google.",
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = signToken({
    userId: user.id,
    storeId: user.storeId,
    role: user.role,
  });

  return { user: sanitizeUser(user), token };
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { store: true },
  });

  if (!user) {
    throw new ApiError(401, "User account not found.");
  }

  return sanitizeUser(user);
}

function getGoogleClient() {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new ApiError(500, "Google OAuth keys are missing in server/.env.");
  }

  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_CALLBACK_URL,
  );
}

export function getGoogleAuthUrl(state) {
  const client = getGoogleClient();

  return client.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    prompt: "select_account",
    state,
  });
}

export async function authenticateWithGoogleCode(code) {
  const client = getGoogleClient();
  const { tokens } = await client.getToken(code);

  if (!tokens.id_token) {
    throw new ApiError(401, "Google did not return an ID token.");
  }

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload?.sub || !payload?.email) {
    throw new ApiError(401, "Could not read Google account details.");
  }

  if (!payload.email_verified) {
    throw new ApiError(401, "Your Google email must be verified.");
  }

  const googleId = payload.sub;
  const normalizedEmail = payload.email.trim().toLowerCase();
  const displayName = payload.name?.trim() || null;

  // 1. Existing Google user
  let user = await prisma.user.findUnique({
    where: { googleId },
    include: { store: true },
  });

  if (!user) {
    // 2. Existing manual user with the same verified email -> link Google ID
    const existingEmailUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { store: true },
    });

    if (existingEmailUser) {
      user = await prisma.user.update({
        where: { id: existingEmailUser.id },
        data: {
          googleId,
          name: existingEmailUser.name || displayName,
        },
        include: { store: true },
      });
    } else {
      // 3. Brand new user -> create User + Store together (can rename store later in Profile)
      const defaultStoreName = displayName
        ? `${displayName}'s Medical Store`
        : "My Medical Store";

      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          googleId,
          name: displayName,
          role: "OWNER",
          store: {
            create: {
              name: defaultStoreName,
            },
          },
        },
        include: { store: true },
      });
    }
  }

  const token = signToken({
    userId: user.id,
    storeId: user.storeId,
    role: user.role,
  });

  return { user: sanitizeUser(user), token };
}
