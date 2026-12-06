/**
 * Centralised Persian user-facing messages.
 * All API responses (success and error) must use these values so the wording
 * stays consistent across modules.
 */
export const MESSAGES = {
  SUCCESS: 'عملیات با موفقیت انجام شد.',
  COMPANY_NOT_FOUND: 'شرکت مورد نظر یافت نشد.',
  COMPANY_PARENT_RULE:
    'شرکت نوع یک نباید والد داشته باشد و سایر انواع باید والد معتبر داشته باشند.',
  COMPANY_PARENT_NOT_FOUND: 'شرکت والد موجود و حذف‌نشده یافت نشد.',
  COMPANY_CYCLE: 'انتخاب خود شرکت یا زیرمجموعهٔ آن به عنوان والد مجاز نیست.',
  COMPANY_REPRESENTATIVE_NOT_FOUND: 'همهٔ نمایندگان باید کاربر موجود و حذف‌نشده باشند.',
  COMPANY_HAS_CHILDREN: 'حذف شرکت دارای فرزند حذف‌نشده مجاز نیست.',
  HEALTH_OK: 'سرویس در وضعیت سالم است.',

  VALIDATION_FAILED: 'داده‌های ورودی نامعتبر است.',
  UNKNOWN_PROPERTY: 'ویژگی ناشناخته در درخواست وجود دارد.',
  BAD_REQUEST: 'درخواست نامعتبر است.',
  UNAUTHORIZED: 'احراز هویت لازم است.',
  FORBIDDEN: 'دسترسی به این منبع مجاز نیست.',
  NOT_FOUND: 'منبع مورد نظر یافت نشد.',
  CONFLICT: 'تداخل در داده‌ها رخ داده است.',
  PAYLOAD_TOO_LARGE: 'حجم داده ارسالی بیش از حد مجاز است.',
  UNSUPPORTED_MEDIA_TYPE: 'نوع محتوای ارسالی پشتیبانی نمی‌شود.',
  TOO_MANY_REQUESTS: 'تعداد درخواست‌ها بیش از حد مجاز است.',
  SERVICE_UNAVAILABLE: 'سرویس در حال حاضر در دسترس نیست.',
  DATABASE_UNAVAILABLE: 'اتصال به پایگاه داده برقرار نیست.',
  INTERNAL_SERVER_ERROR: 'خطای داخلی سرور رخ داده است.',

  // Authentication and authorization
  INVALID_CREDENTIALS: 'نام کاربری یا رمز عبور نامعتبر است.',
  ACCOUNT_INACTIVE: 'حساب کاربری غیرفعال است.',
  ACCOUNT_DELETED: 'حساب کاربری حذف شده است.',
  TOKEN_INVALID: 'توکن دسترسی نامعتبر است.',
  PERMISSION_DENIED: 'شما مجوز انجام این عملیات را ندارید.',

  // Users
  USER_NOT_FOUND: 'کاربر مورد نظر یافت نشد.',
  USER_ALREADY_DELETED: 'کاربر قبلاً حذف شده است.',
  USER_NOT_DELETED: 'کاربر حذف نشده است و قابل بازیابی نیست.',
  NATIONAL_CODE_EXISTS: 'کد ملی وارد شده قبلاً ثبت شده است.',
  PHONE_EXISTS: 'شماره تلفن وارد شده قبلاً ثبت شده است.',
  ROLE_NOT_FOUND: 'نقش مورد نظر یافت نشد.',
  INVALID_NATIONAL_CODE: 'کد ملی وارد شده معتبر نیست.',
  INVALID_PHONE: 'شماره تلفن وارد شده معتبر نیست.',
  USER_STATUS_UNCHANGED: 'وضعیت کاربر تغییری نکرده است.',
  PASSWORD_TOO_SHORT: 'رمز عبور کوتاه‌تر از حد مجاز است.',
  PASSWORD_TOO_LONG: 'رمز عبور نباید بیش از ۷۲ بایت باشد.',
  PASSWORD_FLOW_INVALID: 'این عملیات برای وضعیت رمز عبور حساب مجاز نیست.',
  OTP_INVALID: 'کد یک‌بارمصرف نامعتبر، مصرف‌شده یا منقضی است.',
  OTP_COOLDOWN: 'برای دریافت کد جدید کمی صبر کنید.',
  OTP_SENT: 'کد یک‌بارمصرف ارسال شد.',
  CHALLENGE_INVALID: 'مجوز تغییر رمز نامعتبر، مصرف‌شده یا منقضی است.',
  SMS_UNAVAILABLE: 'ارسال پیامک در حال حاضر پیکربندی نشده یا در دسترس نیست.',
  AVATAR_IMAGE_REQUIRED: 'آواتار باید تصویر معتبر باشد.',

  // RBAC
  ROLE_SLUG_EXISTS: 'نامک (slug) نقش قبلاً استفاده شده است.',
  ROLE_NAME_EXISTS: 'نام نقش قبلاً استفاده شده است.',
  PERMISSION_SLUG_EXISTS: 'نامک (slug) دسترسی قبلاً استفاده شده است.',
  PERMISSION_NOT_FOUND: 'دسترسی مورد نظر یافت نشد.',
  ROLE_PERMISSION_NOT_FOUND: 'این دسترسی به نقش تخصیص داده نشده است.',
  SYSTEM_ROLE_PROTECTED: 'نقش‌های سیستمی قابل حذف یا تغییر نامک نیستند.',
  ROLE_IN_USE: 'این نقش به کاربرانی تخصیص داده شده است و قابل حذف نیست.',
  DELETED_PERMISSION_ASSIGN: 'امکان تخصیص دسترسی حذف‌شده وجود ندارد.',

  // Files
  FILE_REQUIRED: 'فایل ارسالی الزامی است.',
  FILE_NOT_FOUND: 'فایل مورد نظر یافت نشد.',
  FILE_TOO_LARGE: 'حجم فایل بیش از حد مجاز است.',
  FILE_TYPE_NOT_ALLOWED: 'نوع فایل مجاز نیست.',
  FILE_EXTENSION_NOT_ALLOWED: 'پسوند فایل مجاز نیست.',
  FILE_NAME_INVALID: 'نام فایل نامعتبر است.',
  FILE_CONTENT_MISMATCH: 'محتوای فایل با نوع اعلام‌شده مطابقت ندارد.',
  FILE_ACCESS_DENIED: 'دسترسی به این فایل مجاز نیست.',
  FILE_STORAGE_ERROR: 'ذخیره فایل با خطا مواجه شد.',

  // Reference data
  REFERENCE_NOT_FOUND: 'دادهٔ پایه مورد نظر یافت نشد.',
  REFERENCE_PARENT_NOT_FOUND: 'والد معتبر در همین مجموعه یافت نشد.',
  REFERENCE_NAME_EXISTS: 'این نام در همین والد قبلاً ثبت شده و پس از حذف نیز رزرو است.',
  REFERENCE_CYCLE: 'انتخاب خود رکورد یا زیرمجموعهٔ آن به عنوان والد مجاز نیست.',
  REFERENCE_PARENT_INACTIVE: 'رکورد فعال نمی‌تواند زیر والد غیرفعال قرار گیرد.',
  REFERENCE_HAS_CHILDREN: 'حذف رکورد دارای فرزند حذف‌نشده مجاز نیست.',
  REFERENCE_HAS_ACTIVE_CHILDREN: 'غیرفعال کردن رکورد دارای فرزند فعال مجاز نیست.',
} as const;

export type MessageKey = keyof typeof MESSAGES;

/** Maps an HTTP status to the Persian message used when no explicit message exists. */
export const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  400: MESSAGES.BAD_REQUEST,
  401: MESSAGES.UNAUTHORIZED,
  403: MESSAGES.FORBIDDEN,
  404: MESSAGES.NOT_FOUND,
  409: MESSAGES.CONFLICT,
  413: MESSAGES.PAYLOAD_TOO_LARGE,
  415: MESSAGES.UNSUPPORTED_MEDIA_TYPE,
  429: MESSAGES.TOO_MANY_REQUESTS,
  500: MESSAGES.INTERNAL_SERVER_ERROR,
  503: MESSAGES.SERVICE_UNAVAILABLE,
};

/** Persian messages for the most common class-validator constraint keys. */
export const VALIDATION_CONSTRAINT_MESSAGES: Readonly<Record<string, string>> = {
  whitelistValidation: MESSAGES.UNKNOWN_PROPERTY,
  isDefined: 'این فیلد الزامی است.',
  isNotEmpty: 'این فیلد نمی‌تواند خالی باشد.',
  isString: 'این فیلد باید متن باشد.',
  isObject: 'این فیلد باید شیء معتبر باشد.',
  nestedValidation: 'اطلاعات تو در تو باید شیء معتبر باشند.',
  isLength: 'طول مقدار خارج از محدوده مجاز است.',
  isInt: 'این فیلد باید عدد صحیح باشد.',
  isNumber: 'این فیلد باید عدد باشد.',
  isBoolean: 'این فیلد باید مقدار درست یا نادرست باشد.',
  isEmail: 'قالب ایمیل نامعتبر است.',
  isUuid: 'شناسه نامعتبر است.',
  isUrl: 'قالب نشانی نامعتبر است.',
  isIn: 'مقدار ارسالی مجاز نیست.',
  isEnum: 'مقدار ارسالی مجاز نیست.',
  min: 'مقدار کمتر از حد مجاز است.',
  max: 'مقدار بیشتر از حد مجاز است.',
  minLength: 'طول مقدار کمتر از حد مجاز است.',
  maxLength: 'طول مقدار بیشتر از حد مجاز است.',
  matches: 'قالب مقدار نامعتبر است.',
  arrayNotEmpty: 'این فیلد نمی‌تواند خالی باشد.',
  isArray: 'این فیلد باید آرایه باشد.',
  isIranianNationalCode: 'کد ملی وارد شده معتبر نیست.',
  isIranianPhone: 'شماره تلفن وارد شده معتبر نیست.',
  arrayUnique: 'مقادیر تکراری در فهرست مجاز نیست.',
  isUuidString: 'شناسه وارد شده معتبر نیست.',
};
