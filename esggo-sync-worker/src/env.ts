export interface Bindings {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly ALLOWED_ORIGINS?: string;
  readonly ENVIRONMENT?: 'development' | 'production';
  readonly AI?: Ai;
}