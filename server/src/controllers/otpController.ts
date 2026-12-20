import crypto from "crypto";
import mongoose from "mongoose";
import { mailFrom, sendMail } from "../config/mailer";
import { emailBrandFooter, emailLoginGuide, escapeHtml } from "../utils/emailBrand";
import bcrypt from "bcryptjs";
import Otp from "../models/Otp";
import Organization from "../models/Organization";

const COOLDOWN_MS = 90 * 1000;
const MAX_ATTEMPTS = 5;
const VALID_MS = 5 * 60 * 1000;
const LOCKED_MESSAGE = "Too many wrong codes. Please wait 5 minutes and login again.";


const newCode = () => String(crypto.randomInt(100000, 1000000));

const getEmailTemplate = (otp: string, isResend: boolean, currentAttempts: number, orgName: string, loginGuide: string) => {
  const title = isResend ? "New Verification Code" : "Login Verification Code";
  const subText = isResend ? "Here is your new login code." : "You requested a secure login.";

  const attemptsLeft = MAX_ATTEMPTS - currentAttempts;
  const attemptColor = attemptsLeft < 3 ? "#D32F2F" : "#1B5E20";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #2E7D32; padding: 30px 20px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: 1px;">${orgName}</h1>
        <p style="color: #E8F5E9; margin: 5px 0 0; font-size: 14px;">Secure Portal Login</p>
      </div>

      <div style="padding: 40px 30px; text-align: center;">
        <p style="color: #333333; font-size: 16px; margin-bottom: 25px;">Hello,</p>
        <p style="color: #555555; font-size: 15px; line-height: 1.5; margin-bottom: 30px;">
          ${subText} Please use the verification code below to complete the process.
        </p>
        
        <div style="background-color: #F1F8F6; border: 2px dashed #4CAF50; border-radius: 8px; padding: 20px; display: inline-block; margin-bottom: 20px;">
          <span style="font-size: 36px; font-weight: bold; color: #1B5E20; letter-spacing: 8px; font-family: 'Courier New', monospace;">${otp}</span>
        </div>

        <div style="margin-bottom: 30px; border-top: 1px solid #eee; border-bottom: 1px solid #eee; padding: 10px 0;">
            <p style="color: #555; font-size: 13px; margin: 0;">
               Security Check: <strong style="color: ${attemptColor}">Attempt ${currentAttempts} of ${MAX_ATTEMPTS} used</strong>
            </p>
            <p style="color: #777; font-size: 12px; margin: 5px 0 0;">
               (${attemptsLeft} attempts remaining before block)
            </p>
        </div>

        <p style="color: #777777; font-size: 14px; margin-bottom: 5px;">This code is valid for <strong>5 minutes</strong>.</p>
        <p style="color: #999999; font-size: 13px; margin-top: 20px;">If you did not request this, please ignore this email.</p>
      </div>

${loginGuide}
      <div style="background-color: #f5f5f5; padding: 15px; text-align: center; border-top: 1px solid #eeeeee;">
        <p style="color: #888888; font-size: 12px; margin: 0;">
          &copy; ${new Date().getFullYear()} ${orgName}. All rights reserved.
        </p>
      </div>
${emailBrandFooter}
    </div>
  `;
};

const handleControllerError = (error: any, context: string) => {
  console.error(`Error in ${context}:`, error);
  if (error.code === 'EAUTH') {
    return { success: false, message: "Email service authentication failed. Contact Admin." };
  }
  return { success: false, message: `Failed to ${context} (System Error)` };
};

export const sendOtp = async (
  email: string,
  userId: mongoose.Types.ObjectId | string,
  onModel: 'student' | 'admin',
  organizationId: mongoose.Types.ObjectId | string
) => {
  try {
    if (!email) throw new Error("Email is required");
    if (!userId || !onModel) throw new Error("User ID and Model type are required");

    const existingOtp = await Otp.findOne({ email, organizationId });
    if (existingOtp && String(existingOtp.userId) === String(userId)) {
      const resendResult = await resendOtp(email, organizationId as any);
      if (!resendResult.success) {
        return resendResult;
      }
      return { success: true, message: "OTP sent successfully (Resent)" };
    }

    const otp = newCode();
    const hashedOtp = await bcrypt.hash(otp, 10);

    await Otp.deleteMany({ email, organizationId });

    await Otp.create({
      email,
      otp: hashedOtp,
      attempts: 0,
      userId: new mongoose.Types.ObjectId(userId),
      onModel,
      organizationId,
      createdAt: new Date()
    });

    const org = await Organization.findById(organizationId);
    const orgName = org ? org.name : "Secure Portal";

    const mailOptions = {
      from: mailFrom(orgName),
      to: email,
      subject: "Your Login Verification Code",
      html: getEmailTemplate(otp, false, 0, escapeHtml(orgName), org ? emailLoginGuide(org.slug, org.username || org.slug) : ''),
    };

    await sendMail(mailOptions);

    return { success: true, message: "OTP sent successfully" };

  } catch (error) {
    return handleControllerError(error, "send OTP");
  }
};


export const verifyOtp = async (
  email: string,
  otp: string,
  organizationId: string
): Promise<{
  success: boolean;
  message: string;
  remainingAttempts?: number;
  userId?: mongoose.Types.ObjectId;
  onModel?: "student" | "admin";
}> => {
  try {
    if (!email || !otp) {
      return { success: false, message: "Email and OTP required" };
    }

    const otpDoc = await Otp.findOneAndUpdate(
      { email, organizationId, attempts: { $lt: MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' }
    );

    if (!otpDoc) {
      return await Otp.exists({ email, organizationId })
        ? { success: false, message: LOCKED_MESSAGE }
        : { success: false, message: "OTP expired or not found" };
    }

    if (Date.now() - otpDoc.createdAt.getTime() > VALID_MS) {
      return { success: false, message: "OTP expired. Please login again." };
    }

    if (!await bcrypt.compare(otp, otpDoc.otp)) {
      const remainingAttempts = MAX_ATTEMPTS - otpDoc.attempts;
      return remainingAttempts > 0
        ? { success: false, message: "Invalid OTP", remainingAttempts }
        : { success: false, message: LOCKED_MESSAGE };
    }

    const used = await Otp.deleteOne({ _id: otpDoc._id });
    if (used.deletedCount === 0) {
      return { success: false, message: "OTP expired or not found" };
    }

    return { success: true, message: "OTP verified successfully", userId: otpDoc.userId, onModel: otpDoc.onModel };

  } catch (error) {
    return handleControllerError(error, "verify OTP");
  }
};

export const resendOtp = async (email: string, organizationId: string) => {
  try {
    if (!email) throw new Error("Email is required");

    const existingOtp = await Otp.findOne({ email, organizationId });

    if (!existingOtp) {
      return {
        success: false,
        message: "OTP expired. Please login again."
      };
    }

    if (existingOtp.attempts >= MAX_ATTEMPTS) {
      return {
        success: false,
        message: LOCKED_MESSAGE
      };
    }

    const elapsed = Date.now() - existingOtp.createdAt.getTime();
    if (elapsed < COOLDOWN_MS) {
      return {
        success: false,
        message: `Please wait ${Math.ceil((COOLDOWN_MS - elapsed) / 1000)} seconds before resending`,
      };
    }

    const otp = newCode();
    const hashedOtp = await bcrypt.hash(otp, 10);

    existingOtp.otp = hashedOtp;
    existingOtp.createdAt = new Date();

    await existingOtp.save();

    const org = await Organization.findById(organizationId);
    const orgName = org ? org.name : "Secure Portal";

    const mailOptions = {
      from: mailFrom(orgName),
      to: email,
      subject: "Your New Verification Code",
      html: getEmailTemplate(otp, true, existingOtp.attempts, escapeHtml(orgName), org ? emailLoginGuide(org.slug, org.username || org.slug) : ''),
    };

    await sendMail(mailOptions);

    return { success: true, message: "OTP resent successfully" };

  } catch (error) {
    return handleControllerError(error, "resend OTP");
  }
};
