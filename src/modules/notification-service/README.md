# Notification Service Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Design Patterns](#design-patterns)
4. [Notification Channels](#notification-channels)
5. [Module Structure](#module-structure)
6. [Queue Processing](#queue-processing)
7. [Usage Examples](#usage-examples)
8. [API Reference](#api-reference)

## Overview

The Notification Service is a comprehensive notification system that supports multiple delivery channels (SMS, Email, Zalo, Mobile App, In-App) for both customers and employees. It implements several design patterns to ensure flexibility, maintainability, and extensibility.

### Key Features

- **Multi-channel Support**: SMS, Email, Zalo, Mobile App (customer), In-App (employee)
- **Design Patterns**: Strategy, Observer, and Factory patterns
- **Queue-based Processing**: Asynchronous notification processing using BullMQ
- **Event-driven Architecture**: Observer pattern for notification events
- **Template Management**: Support for notification templates
- **Status Tracking**: Track notification status (PENDING, SENT, FAILED)

## Architecture

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Notification Service                      │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐      ┌──────────────┐      ┌────────────┐  │
│  │   Strategy   │      │   Observer   │      │   Factory  │  │
│  │    Pattern   │      │    Pattern   │      │   Pattern  │  │
│  └──────────────┘      └──────────────┘      └────────────┘  │
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              Notification Channels                      │ │
│  ├──────────┬──────────┬──────────┬──────────┬─────────────┤ │
│  │   SMS    │  Email   │   Zalo   │  Mobile  │   IN_APP    │ │
│  └──────────┴──────────┴──────────┴──────────┴─────────────┘ │
│                                                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              Queue Processing (BullMQ)                  │ │
│  ├──────────┬───────────┬──────────┐                       │ │
│  │ SMS Queue│Email Queue│Zalo Queue│                       │ │
│  └──────────┴───────────┴──────────┘───────────────────────┘ │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Component Flow

1. **Request** → `SenderService` receives notification request
2. **Strategy Selection** → Selects appropriate strategy based on channel
3. **Queue** → Adds job to appropriate queue (SMS/Email/Zalo)
4. **Processing** → Processor picks up job and executes
5. **Observer** → Notifies observers about success/failure
6. **Status Update** → Updates notification status in database

## Design Patterns

### 1. Strategy Pattern

The Strategy pattern is used to encapsulate different notification delivery methods. Each channel (SMS, Email, Zalo, Mobile, IN_APP) implements the `INotificationStrategy` interface.

#### Strategy Interface

```typescript
interface INotificationStrategy {
  sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void>;
  sendSignatureWarning?(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void>;
  getChannelName(): string;
}
```

#### Strategy Implementations

- **SmsNotificationStrategy**: Handles SMS notifications
- **EmailNotificationStrategy**: Handles Email notifications
- **ZaloNotificationStrategy**: Handles Zalo notifications
- **MobileNotificationStrategy**: Handles customer mobile app notifications
- **InAppNotificationStrategy**: Handles employee in-app notifications

#### Benefits

- Easy to add new notification channels
- Each strategy is independently testable
- Clear separation of concerns

### 2. Observer Pattern

The Observer pattern is used to notify multiple components about notification events (sent, failed, status changed).

#### Components

- **NotificationSubject**: Manages observers and notifies them of events
- **LoggingNotificationObserver**: Logs notification events
- **StatusUpdateNotificationObserver**: Updates notification status

#### Event Types

```typescript
interface NotificationEvent {
  platformId: number;
  channel: string;
  receiverPhone?: string;
  receiverEmail?: string;
  receiverId?: number;
  message?: string;
  timestamp: Date;
}

interface NotificationStatusEvent {
  platformId: number;
  channel: string;
  notificationId: number;
  oldStatus: NotificationStatus;
  newStatus: NotificationStatus;
  timestamp: Date;
}
```

#### Benefits

- Decoupled event handling
- Easy to add new observers
- Centralized event management

### 3. Factory Pattern

The Factory pattern is used in the Zalo module to create appropriate FNS senders based on channel type (OTP or CARE).

#### Zalo Factory

```typescript
class ZaloFnsSenderFactory {
  getSender(channelType: ZaloChannelType): IZaloFnsSender
  determineChannelType(jobName: string): ZaloChannelType
}
```

#### Zalo Channel Types

- **OTP**: For security messages (OTP codes)
- **CARE**: For customer care messages (appointments, reminders, etc.)

#### Benefits

- Encapsulates sender creation logic
- Easy to add new Zalo channel types
- Centralized configuration

## Notification Channels

### Channel Overview

| Channel | Target | Description | Queue |
|---------|--------|-------------|-------|
| SMS | Customer & Employee | Text messages via SMS gateway | `QUEUE_NAME.SMS` |
| Email | Customer & Employee | Email notifications | `QUEUE_NAME.EMAIL` |
| Zalo | Customer & Employee | Zalo messages (FNS or Direct API mode) | `QUEUE_NAME.ZALO` |
| Mobile | Customer only | In-app notifications for mobile app | N/A (direct DB) |
| IN_APP | Employee only | In-app notifications for employees | N/A (direct DB) |

### Channel Details

#### 1. SMS Channel

- **Service**: `SmsService`
- **Strategy**: `SmsNotificationStrategy`
- **Queue**: `QUEUE_NAME.SMS`
- **Processor**: `SMSProcessor`
- **Features**:
  - OTP delivery
  - Appointment notifications
  - Re-examination reminders
  - Signature warnings (not supported)

#### 2. Email Channel

- **Service**: `EmailService`
- **Strategy**: `EmailNotificationStrategy`
- **Queue**: `QUEUE_NAME.EMAIL`
- **Processor**: `EmailProcessor`
- **Features**:
  - OTP delivery
  - Signature warnings
  - Custom email notifications

#### 3. Zalo Channel

- **Service**: `ZaloService`
- **Strategy**: `ZaloNotificationStrategy`
- **Queue**: `QUEUE_NAME.ZALO`
- **Processor**: `ZaloProcessor`
- **Factory**: `ZaloFnsSenderFactory`
- **Modes**: Supports both FNS and Direct API modes
  - **FNS Mode** (default): Uses FNS service
    - `OtpFnsSender`: For OTP messages
    - `CareFnsSender`: For customer care messages
  - **Direct API Mode**: Connects directly to Zalo API
    - `OtpDirectSender`: For OTP messages (requires token management)
    - `CareDirectSender`: For customer care messages (requires token management)
- **Features**:
  - OTP delivery
  - Appointment notifications
  - Reminder checkups
  - Signature warnings
- **Token Management** (Direct API mode only):
  - Automatic token initialization on startup
  - Daily token expiry check at 8 AM
  - Automatic token refresh

#### 4. Mobile Channel (Customer)

- **Strategy**: `MobileNotificationStrategy`
- **Target**: Customers only
- **Storage**: Direct database storage (no queue)
- **Features**:
  - OTP delivery
  - Signature warnings
  - In-app notifications for mobile app

#### 5. IN_APP Channel (Employee)

- **Strategy**: `InAppNotificationStrategy`
- **Target**: Employees only
- **Storage**: Direct database storage (no queue)
- **Features**:
  - Employee notifications
  - OTP delivery (if needed)
  - Custom employee messages

## Module Structure

```
notification-service/
├── categories/              # Category management
├── email/                   # Email module
│   ├── email.service.ts
│   ├── email.processor.ts
│   └── email.module.ts
├── sms/                     # SMS module
│   ├── sms.service.ts
│   ├── sms.processor.ts
│   └── sms.module.ts
├── zalo/                    # Zalo module
│   ├── zalo.service.ts
│   ├── zalo.processor.ts
│   ├── zalo.module.ts
│   ├── factories/           # Factory pattern for FNS senders
│   │   ├── zalo-fns-sender.factory.ts
│   │   ├── otp-fns-sender.ts
│   │   └── care-fns-sender.ts
│   └── services/
│       └── zalo-template-builder.service.ts
├── notifications/           # Core notification module
│   ├── notification.service.ts
│   ├── notification.repository.ts
│   └── notification.module.ts
├── notification-templates/  # Template management
├── strategies/              # Strategy pattern implementations
│   ├── notification-strategy.interface.ts
│   ├── sms-notification.strategy.ts
│   ├── email-notification.strategy.ts
│   ├── zalo-notification.strategy.ts
│   ├── mobile-notification.strategy.ts
│   └── in-app-notification.strategy.ts
├── observers/               # Observer pattern
│   ├── notification-subject.ts
│   ├── logging-notification.observer.ts
│   └── status-update-notification.observer.ts
├── sender.service.ts        # Main service using Strategy pattern
└── notification-service.module.ts
```

### Module Dependencies

```
NotificationServiceModule
├── NotificationModule (forwardRef with SmsModule, ZaloModule)
├── SmsModule (forwardRef with NotificationModule)
├── ZaloModule (forwardRef with NotificationModule)
├── EmailModule
└── NotificationTemplateModule
```

**Note**: `forwardRef()` is used to resolve circular dependencies between modules.

## Queue Processing

### Queue Configuration

All notification channels use BullMQ for asynchronous processing:

```typescript
BullModule.registerQueue({
  name: QUEUE_NAME.SMS, // or EMAIL, ZALO
  defaultJobOptions: {
    delay: 5000,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: true,
    removeOnFail: true,
  },
})
```

### Queue Flow

1. **Add to Queue**: Service adds job to queue
   ```typescript
   await this.smsQueue.add('sendSMS', { phone, message, notificationId });
   ```

2. **Processor Picks Up**: Processor processes job
   ```typescript
   @Processor(QUEUE_NAME.SMS)
   export class SMSProcessor extends WorkerHost {
     async process(job: Job) {
       await this.smsService.sendSMS(phone, message, notificationId);
     }
   }
   ```

3. **Status Update**: Updates notification status in database

### Queue Jobs

#### SMS Queue
- Job name: `sendSMS`
- Data: `{ phone: string, message: string, notificationId: number }`

#### Email Queue
- Job name: `sendEmail`
- Data: `{ to: string, subject: string, html: string, notificationId: number }`

#### Zalo Queue
- Job names:
  - `SEND_OTP`
  - `SEND_APPOINTMENT`
  - `SEND_REMINDER_CHECKUP`
  - `SEND_SIGNATURE_WARNING`
- Data: Varies by job type

## Usage Examples

### 1. Send OTP to Customer

```typescript
// Via gRPC or HTTP
await senderService.sendOtpToCustomer(
  platformId,
  otpCode,
  {
    phone: '0123456789',
    email: 'customer@example.com',
    otpDeliveryMethod: NOTIFICATION_METHOD.SMS, // or EMAIL, ZALO, MOBILE
  }
);
```

### 2. Send Signature Warning

```typescript
await senderService.sendSignatureWarning(
  platformId,
  '31/12/2025',
  {
    phone: '0123456789',
    email: 'customer@example.com',
    otpDeliveryMethod: NOTIFICATION_METHOD.EMAIL, // or ZALO, MOBILE
  }
);
```

### 3. Send Notification to Employee

```typescript
await senderService.sendToEmployee(
  platformId,
  employeeId,
  'John Doe',
  'You have a new appointment assigned',
  {
    templateId: 1,
    phone: '0123456789',
    channel: NOTIFICATION_METHOD.IN_APP, // Default
  }
);
```

### 4. Create SMS Notification

```typescript
await notificationService.createSMSNotification(
  creatorUser,
  {
    receiverId: 1,
    receiverName: 'Customer Name',
    receiverPhone: '0123456789',
    type: NotificationType.OTP,
    otp: '123456',
  }
);
```

### 5. Create Appointment Notification

```typescript
await notificationService.createAppointmentNotification(
  creatorUser,
  {
    receiverId: 1,
    receiverName: 'Customer Name',
    receiverPhone: '0123456789',
    receiverEmail: 'customer@example.com',
    message: 'Your appointment is scheduled...',
    appointmentId: 123,
    method: NotificationMethod.SMS, // or ZALO
    nurseId: 456,
  }
);
```

## API Reference

### SenderService

Main service for sending notifications using Strategy pattern.

#### Methods

##### `sendOtpToCustomer(platformId, otpCode, data)`

Send OTP to customer via specified channel.

**Parameters:**
- `platformId: number` - Platform ID
- `otpCode: string` - OTP code
- `data: { phone: string, email?: string, otpDeliveryMethod: NotificationMethod }`

**Returns:** `Promise<void>`

**Throws:** `BaseException` if delivery method is invalid

##### `sendSignatureWarning(platformId, date, data)`

Send signature warning notification.

**Parameters:**
- `platformId: number` - Platform ID
- `date: string` - Expiration date
- `data: { phone?: string, email?: string, otpDeliveryMethod: NotificationMethod }`

**Returns:** `Promise<void>`

**Throws:** `BaseException` if SMS method is used (not supported)

##### `sendToEmployee(platformId, employeeId, employeeName, message, options?)`

Send notification to employee.

**Parameters:**
- `platformId: number` - Platform ID
- `employeeId: number` - Employee ID
- `employeeName: string` - Employee name
- `message: string` - Notification message
- `options?: { templateId?: number, phone?: string, channel?: NotificationMethod }`

**Returns:** `Promise<void>`

##### `updateNotificationStatus(notificationId, platformId, oldStatus, newStatus, channel)`

Update notification status and notify observers.

**Parameters:**
- `notificationId: number` - Notification ID
- `platformId: number` - Platform ID
- `oldStatus: NotificationStatus` - Previous status
- `newStatus: NotificationStatus` - New status
- `channel: NotificationMethod` - Notification channel

**Returns:** `Promise<void>`

### NotificationService

Core notification service for managing notifications.

#### Methods

##### `createSMSNotification(creatorUser, data)`

Create and send SMS notification.

##### `createAppointmentNotification(creatorUser, data)`

Create and send appointment notification via SMS or Zalo.

##### `sendOtpToCustomer(platformId, otpCode, data)`

Send OTP to customer (delegates to SmsService).

### Notification Channels

#### SMS Service

- `sendOtpToCustomer(platformId, otpCode, data)`
- `createSMSNotification(creatorUser, data)`
- `createSMSNotificationBase(data)`
- `createSMSNotificationForReExamination(data)`
- `sendSMS(phone, message, notificationId)` - Called by processor
- `addQueue(phone, message, notificationId)` - Add to queue

#### Email Service

- `sendOtpToCustomer(platformId, otpCode, data)`
- `sendSignatureWarning(date, data)`

#### Zalo Service

- `sendOtpToCustomer(platformId, otpCode, data)`
- `sendSignatureWarning(date, data)`
- `sendAppointmentToCustomer(data)`
- `sendReminderCheckupToCustomer(data)`
- `sendZalo(name, notificationId, data)` - Called by processor

## Environment Variables

### SMS Configuration
- `SMS_ENDPOINT` - SMS gateway endpoint
- `SMS_FROM` - SMS sender number
- `SMS_USER` - SMS gateway username
- `SMS_PASSWORD` - SMS gateway password

### Zalo Configuration

#### FNS Mode (Default)
- `ZALO_USE_FNS` - Set to `true` or omit to use FNS mode (default: `true`)
- `FNS_SEND_MESSAGE_ENDPOINT` - FNS service endpoint
- `FNS_APP_OTP_ID` - FNS OTP app ID
- `FNS_SECRET_OTP_KEY` - FNS OTP secret key
- `FNS_APP_CSKH_ID` - FNS customer care app ID
- `FNS_SECRET_CSKH_KEY` - FNS customer care secret key
- `FNS_TEMPLATE_OTP` - FNS OTP template ID
- `FNS_TEMPLATE_SIGNATURE_WARNING` - FNS signature warning template ID

#### Direct API Mode
- `ZALO_USE_FNS` - Set to `false` to use Direct API mode
- `ZALO_OTP_APP_ID` - Zalo OTP Official Account app ID
- `ZALO_OTP_SECRET_KEY` - Zalo OTP Official Account secret key
- `ZALO_CSKH_APP_ID` - Zalo Customer Care Official Account app ID
- `ZALO_CSKH_SECRET_KEY` - Zalo Customer Care Official Account secret key
- **Note**: Direct API mode requires OAuth flow to obtain initial tokens

### Processor Configuration
- `PROCESSOR_INSTANCE` - Enable SMS/Email processors (`true`/`false`)
- `PROCESSOR_INSTANCE_ZALO` - Enable Zalo processor (`true`/`false`)

## Best Practices

1. **Always use queues**: Never call `sendSMS()` or `sendZalo()` directly. Use `addQueue()` or queue methods.

2. **Handle errors**: All notification methods throw `BaseException` on errors. Handle them appropriately.

3. **Use templates**: Prefer using notification templates over hardcoded messages.

4. **Check channel support**: Not all channels support all notification types (e.g., SMS doesn't support signature warnings).

5. **Observer pattern**: Use observers for cross-cutting concerns (logging, status updates) rather than modifying core logic.

6. **Strategy pattern**: When adding new channels, implement `INotificationStrategy` interface.

7. **Factory pattern**: For Zalo, use `ZaloFnsSenderFactory` to get appropriate sender based on message type.

## Troubleshooting

### Common Issues

1. **Circular Dependency Error**
   - **Solution**: Ensure `forwardRef()` is used in module imports

2. **Queue Not Processing**
   - **Check**: `PROCESSOR_INSTANCE` environment variable is set to `true`
   - **Check**: Redis connection is working
   - **Check**: Processor is registered in module

3. **Notification Status Not Updating**
   - **Check**: Observer is attached to `NotificationSubject`
   - **Check**: Database connection is working

4. **Zalo Messages Not Sending**
   - **Check**: FNS credentials are correct
   - **Check**: Template IDs are valid
   - **Check**: Phone number format is correct

## Zalo Modes

### FNS Mode (Default)

FNS mode uses an external FNS service to send Zalo messages. This mode doesn't require token management.

**Configuration:**
```env
ZALO_USE_FNS=true  # or omit (default)
FNS_SEND_MESSAGE_ENDPOINT=https://fns.example.com/send
FNS_APP_OTP_ID=your_otp_app_id
FNS_SECRET_OTP_KEY=your_otp_secret
FNS_APP_CSKH_ID=your_cskh_app_id
FNS_SECRET_CSKH_KEY=your_cskh_secret
```

**Advantages:**
- No token management required
- Simpler setup
- No OAuth flow needed

### Direct API Mode

Direct API mode connects directly to Zalo API. This mode requires token management and OAuth flow.

**Configuration:**
```env
ZALO_USE_FNS=false
ZALO_OTP_APP_ID=your_otp_app_id
ZALO_OTP_SECRET_KEY=your_otp_secret
ZALO_CSKH_APP_ID=your_cskh_app_id
ZALO_CSKH_SECRET_KEY=your_cskh_secret
```

**Setup Steps:**

1. **Initial OAuth Flow:**
   - Call `createAuthRequest()` to get OAuth URL
   - User authorizes the app
   - Call `handleCallback()` with authorization code to get tokens

2. **Token Management:**
   - Tokens are automatically initialized on module startup (if `PROCESSOR_INSTANCE_ZALO=true`)
   - Daily token expiry check runs at 8 AM (via `ZaloScheduler`)
   - Tokens are automatically refreshed when expired

3. **Token Refresh:**
   - System automatically refreshes tokens using refresh token
   - If refresh token expires, OAuth flow must be repeated

**Advantages:**
- Direct control over Zalo API
- No dependency on FNS service
- Full access to Zalo API features

**Disadvantages:**
- Requires OAuth setup
- Token management complexity
- Need to handle token expiry

## Future Enhancements

- [ ] Add support for push notifications
- [ ] Add support for WhatsApp
- [ ] Add notification scheduling
- [ ] Add notification batching
- [ ] Add retry mechanism with exponential backoff
- [ ] Add notification analytics
- [ ] Add webhook support for external integrations

