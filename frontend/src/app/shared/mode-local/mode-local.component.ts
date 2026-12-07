import { Component } from '@angular/core';

import { MODE_V2_LOCAL } from '../../core/api.config';

/** Rappel affiché tant que le backend V2 n'est pas livré (voir MODE_V2_LOCAL dans api.config.ts). */
@Component({
  selector: 'app-mode-local',
  template: `
    <p class="mode-local" *ngIf="actif" role="note">
      ℹ️ Version 2 en mode local : les modifications de cette page sont enregistrées dans ce navigateur
      (le backend V2 n'est pas encore livré) et ne sont pas écrites dans la base Oracle.
    </p>`,
  styles: [`
    .mode-local { margin: 0 0 18px; padding: 10px 14px; border-radius: 10px; background: #eef4ff; color: #1f4fb3; font-size: 13px; line-height: 1.4; }
  `],
})
export class ModeLocalComponent {
  readonly actif = MODE_V2_LOCAL;
}
