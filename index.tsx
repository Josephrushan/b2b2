
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection, APP_INITIALIZER } from '@angular/core';
import { provideRouter, withHashLocation, withComponentInputBinding } from '@angular/router';

import { AppComponent } from './src/app.component';
import { routes } from './src/app.routes';
import { SiteConfigService } from './src/services/site-config.service';

export function initializeAppFactory(
  siteConfigService: SiteConfigService
): () => Promise<void> {
  return () => siteConfigService.loadConfig();
}

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeAppFactory,
      deps: [SiteConfigService],
      multi: true,
    },
  ],
}).catch((err) => console.error(err));

// AI Studio always uses an `index.tsx` file for all project types.