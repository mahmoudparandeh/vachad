import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SmsConfig } from '@config/sms.configuration';
import { SMS_PROVIDERS, type SmsGatewayProvider } from './sms-provider';

@Injectable()
export class SmsProviderRegistry implements OnModuleInit {
  constructor(private readonly config: ConfigService, @Inject(SMS_PROVIDERS) private readonly providers: SmsGatewayProvider[]) {}

  onModuleInit() {
    if (new Set(this.providers.map((provider) => provider.id)).size !== this.providers.length)
      throw new Error('Duplicate SMS provider registration');
    const settings = this.config.getOrThrow<SmsConfig>('sms');
    if (settings.enabled && (!this.providers.some((provider) => provider.id === settings.primaryProvider && provider.enabled) || settings.providerOrder.some((id) => !this.providers.some((provider) => provider.id === id))))
      throw new Error('SMS_PRIMARY_PROVIDER and SMS_PROVIDER_ORDER must reference registered providers; primary must be enabled');
  }

  ordered(): SmsGatewayProvider[] {
    const settings = this.config.getOrThrow<SmsConfig>('sms');
    if (!settings.enabled) return [];
    const order = [settings.primaryProvider, ...settings.providerOrder.filter((id) => id !== settings.primaryProvider)];
    return order.flatMap((id) => this.providers.filter((provider) => provider.id === id && provider.enabled)).slice(0, settings.failoverEnabled ? 4 : 1);
  }
}
