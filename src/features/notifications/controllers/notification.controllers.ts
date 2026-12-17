import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import {
  NotificationChannel,
  NotificationRequestPayload,
  NotificationTemplateInput,
} from "../enums/notification.enums.js";
import { NotificationService } from "../services/notification.services.js";

type RequestFor<C extends NotificationChannel> = Omit<
  Extract<NotificationRequestPayload, { channel: C }>,
  "channel"
>;

export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  sendEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.EMAIL>;
    await this.enqueue({ ...body, channel: NotificationChannel.EMAIL }, res);
  });

  sendSms = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.SMS>;
    await this.enqueue({ ...body, channel: NotificationChannel.SMS }, res);
  });

  sendWhatsapp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.WHATSAPP>;
    await this.enqueue({ ...body, channel: NotificationChannel.WHATSAPP }, res);
  });

  sendPush = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.PUSH>;
    await this.enqueue({ ...body, channel: NotificationChannel.PUSH }, res);
  });

  sendInApp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.IN_APP>;
    await this.enqueue({ ...body, channel: NotificationChannel.IN_APP }, res);
  });

  sendSlack = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.SLACK>;
    await this.enqueue({ ...body, channel: NotificationChannel.SLACK }, res);
  });

  sendWebhook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RequestFor<NotificationChannel.WEBHOOK>;
    await this.enqueue({ ...body, channel: NotificationChannel.WEBHOOK }, res);
  });

  upsertTemplate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const template = await this.service.upsertTemplate(req.body as NotificationTemplateInput);
    ApiResponse.success(res, {
      statusCode: 200,
      message: "Notification template saved",
      data: template,
      variable: "template",
    });
  });

  private async enqueue(payload: NotificationRequestPayload, res: Response): Promise<void> {
    const notification = await this.service.enqueue(payload);
    ApiResponse.success(res, {
      statusCode: 202,
      message: "Notification queued",
      data: notification,
      variable: "notification",
    });
  }
}
