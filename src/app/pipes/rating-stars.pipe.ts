import { Pipe, PipeTransform } from '@angular/core';

// Pipe Standalone qui transforme une note numérique en étoiles lisibles (ex. 4 -> ★★★★☆ (4/5))
@Pipe({
  name: 'ratingStars',
  standalone: true,
})
export class RatingStarsPipe implements PipeTransform {
  transform(rating: number | null | undefined): string {
    if (rating === null || rating === undefined || rating <= 0) {
      return 'Aucun avis';
    }
    const clamped = Math.min(5, Math.max(0, rating));
    const filled = Math.round(clamped);
    const formatted = Number(clamped.toFixed(1));
    return `${'★'.repeat(filled)}${'☆'.repeat(5 - filled)} (${formatted}/5)`;
  }
}
