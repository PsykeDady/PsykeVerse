import { ActivatedRoute } from '@angular/router';
import { auditTime, combineLatest, merge, skip, take } from 'rxjs';

// Il primo stato arriva subito, così prerendering e idratazione partono dalla
// stessa vista. I cambi successivi di parametri e query vengono accorpati.
export function routeState(route: ActivatedRoute) {
  const state = combineLatest([route.paramMap, route.queryParamMap]);
  return merge(state.pipe(take(1)), state.pipe(skip(1), auditTime(0)));
}
