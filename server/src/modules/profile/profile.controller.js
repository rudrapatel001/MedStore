import {
  getProfileByUserId,
  updateProfileForUser,
  changePasswordForUser,
} from "./profile.service.js";

export async function getProfile(req, res) {
  const profile = await getProfileByUserId(req.user.userId);
  res.json({ success: true, profile });
}

export async function updateProfile(req, res) {
  const profile = await updateProfileForUser(
    req.user.userId,
    req.user.storeId,
    req.body,
  );
  res.json({ success: true, profile });
}

export async function changePassword(req, res) {
  await changePasswordForUser(req.user.userId, req.body);
  res.json({ success: true, message: "Password updated successfully." });
}
