import { Pipe, PipeTransform } from '@angular/core';

// Pipe Standalone qui raccourcit un texte long à une limite donnée
@Pipe({
  name: 'truncate',
  standalone: true,
})
export class TruncatePipe implements PipeTransform {
  transform(value: string | null | undefined, limit = 100): string {
    if (!value) {
      return '';
    }
    const trimmed = value.trim();
    if (trimmed.length <= limit) {
      return trimmed;
    }
    return `${trimmed.slice(0, limit).trimEnd()}...`;
  }
}
