import bcrypt from "bcryptjs";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

function formatProfile(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    storeId: user.storeId,
    hasPassword: Boolean(user.passwordHash),
    hasGoogleLinked: Boolean(user.googleId),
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

export async function getProfileByUserId(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { store: true },
  });

  if (!user) {
    throw new ApiError(404, "User profile not found.");
  }

  return formatProfile(user);
}

export async function updateProfileForUser(userId, storeId, payload) {
  const ownerName = payload.name?.trim() || null;
  const storeName = payload.storeName?.trim();
  const address = payload.address?.trim() || null;
  const phone = payload.phone?.trim() || null;
  const expiryAlertDays = Number(payload.expiryAlertDays);

  if (!storeName) {
    throw new ApiError(400, "Store name is required.");
  }

  if (
    !Number.isInteger(expiryAlertDays) ||
    expiryAlertDays < 1 ||
    expiryAlertDays > 365
  ) {
    throw new ApiError(
      400,
      "Expiry alert threshold must be a whole number between 1 and 365 days.",
    );
  }

  const updatedUser = await prisma.$transaction(async (tx) => {
    await tx.store.update({
      where: { id: storeId },
      data: {
        name: storeName,
        address,
        phone,
        expiryAlertDays,
      },
    });

    return tx.user.update({
      where: { id: userId },
      data: { name: ownerName },
      include: { store: true },
    });
  });

  return formatProfile(updatedUser);
}

export async function changePasswordForUser(
  userId,
  { currentPassword, newPassword },
) {
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "New password must be at least 6 characters long.");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      throw new ApiError(400, "Current password is required.");
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, "Current password is incorrect.");
    }
  }

  const newHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });
}
