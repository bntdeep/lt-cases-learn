import './styles.css';
import { parseRoute } from './router';
import { renderCase } from './views/caseView';
import { renderHard } from './views/hardView';
import { renderOverview } from './views/overview';

const app = document.getElementById('app');
if (!app) throw new Error('#app не найден');

function render(): void {
  const route = parseRoute(location.hash);
  if (route.name === 'case') {
    app!.replaceChildren(renderCase(route));
    // Клик по строке «мн.» на главной → сразу к блоку множественного числа.
    const target = route.num === 'pl' ? document.getElementById('noun-pl') : null;
    if (target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  } else if (route.name === 'hard') {
    app!.replaceChildren(renderHard());
    window.scrollTo(0, 0);
  } else {
    app!.replaceChildren(renderOverview());
    window.scrollTo(0, 0);
  }
}

window.addEventListener('hashchange', render);
render();
