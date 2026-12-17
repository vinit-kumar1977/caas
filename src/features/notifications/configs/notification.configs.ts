import { notificationConfig } from "../../../configs/notification.configs.js";

export function validateNotificationConfig(): void {
  const { email, twilio, firebase } = notificationConfig;
  const problems: string[] = [];

  if (email.host && ((email.user && !email.pass) || (!email.user && email.pass))) {
    problems.push("SMTP_USER and SMTP_PASS must be set together");
  }
  if ((twilio.accountSid && !twilio.authToken) || (!twilio.accountSid && twilio.authToken)) {
    problems.push("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set together");
  }
  if (twilio.accountSid && twilio.authToken && !twilio.smsFrom && !twilio.messagingServiceSid && !twilio.whatsappFrom) {
    problems.push("Twilio needs TWILIO_SMS_FROM, TWILIO_MESSAGING_SERVICE_SID or TWILIO_WHATSAPP_FROM");
  }
  if (firebase.serviceAccount) {
    try {
      JSON.parse(firebase.serviceAccount);
    } catch {
      problems.push("FIREBASE_SERVICE_ACCOUNT is not valid JSON");
    }
  }

  if (problems.length) {
    throw new Error(`Invalid notification config:\n - ${problems.join("\n - ")}`);
  }
}