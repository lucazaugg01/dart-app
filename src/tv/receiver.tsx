import { createRoot } from 'react-dom/client';
import { announce, clipFor, preload } from '../audio/announcer';
import { CAST_NAMESPACE, type Board, type StateMessage } from '../cast/protocol';
import '@fontsource/oswald/latin-400.css';
import '@fontsource/oswald/latin-600.css';
import '../theme.css';
import './tv.css';
import { Scoreboard } from './Scoreboard';

declare const cast: any;

const root = createRoot(document.getElementById('root')!);
let previous: Board | null = null;
function show(board: Board | null) {
  const clip = clipFor(previous, board);
  previous = board;
  if (clip) announce(clip);
  root.render(<Scoreboard board={board} />);
}
show(null);
void preload();

// Zum Ausprobieren am Computer (ist in der veröffentlichten App nicht enthalten).
if (import.meta.env.DEV) (window as any).showBoard = show;

const context = cast.framework.CastReceiverContext.getInstance();
context.addCustomMessageListener(CAST_NAMESPACE, (event: { data: StateMessage }) => {
  if (event.data?.type === 'state') show(event.data.board);
});

const options = new cast.framework.CastReceiverOptions();
// Sonst beendet der Chromecast die Seite nach einigen Minuten ohne Video.
options.disableIdleTimeout = true;
options.customNamespaces = { [CAST_NAMESPACE]: cast.framework.system.MessageType.JSON };
context.start(options);
