/**
 * Console Notification Adapter (for development/testing)
 */

import { INotificationAdapter, Notification, NotificationResult } from './index';

export class ConsoleNotificationAdapter implements INotificationAdapter {
  name = 'console-notification';
  channel = 'webhook' as const;

  supports(channel: string): boolean {
    return channel === 'console' || channel === 'webhook';
  }

  async send(notification: Notification): Promise<NotificationResult> {
    console.log('📬 Notification:', {
      type: notification.type,
      title: notification.title,
      message: notification.message,
      priority: notification.priority || 'normal',
      data: notification.data,
    });

    return {
      success: true,
      messageId: `console-${Date.now()}`,
    };
  }
}
