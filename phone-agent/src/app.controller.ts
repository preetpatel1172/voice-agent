import { Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { AppService } from './app.service';
import OpenAI from 'openai';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

@Controller()
export class AppController {
  private client: OpenAI;

  constructor(private readonly appService: AppService) {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // Crash with a clear message (instead of OpenAIError)
      throw new Error(
        'OPENAI_API_KEY is missing. Make sure .env is in the project root and ConfigModule.forRoot() is enabled.',
      );
    }

    this.client = new OpenAI({
      apiKey,
      webhookSecret: process.env.OPENAI_WEBHOOK_SECRET, // must be this exact name
    });
  }

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('webhook')
  @HttpCode(200)
  async webHookVerification(@Req() req: RawBodyRequest<Request>) {
    try {
      const rawBody = req.rawBody?.toString('utf8');
      if (!rawBody) return 'missing raw body';

      const event = await this.client.webhooks.unwrap(
        rawBody,
        req.headers as Record<string, string>,
      );

      if (event.type === 'realtime.call.incoming') {
        console.log('Testing success');
        return 'pong';
      }

      return 'ok';
    } catch (e) {
      console.error('Error', e);
      return 'invalid signature';
    }
  }
}
