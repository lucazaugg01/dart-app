import { createRoot } from 'react-dom/client';
import { announce, clipFor, preload } from '../audio/announcer';
import { CAST_NAMESPACE, version, type Board, type StateMessage, type VersionMessage } from '../cast/protocol';
import '../fonts/fonts.css';
import '../theme.css';
import './tv.css';
import { prepareScene } from './BullOff';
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
void prepareScene();

// Zum Ausprobieren am Computer (ist in der veröffentlichten App nicht enthalten).
if (import.meta.env.DEV) (window as any).showBoard = show;

const context = cast.framework.CastReceiverContext.getInstance();
context.addCustomMessageListener(CAST_NAMESPACE, (event: { data: StateMessage; senderId: string }) => {
  if (event.data?.type !== 'state') return;
  show(event.data.board);
  const reply: VersionMessage = { type: 'version', version: version() };
  context.sendCustomMessage(CAST_NAMESPACE, event.senderId, reply);
});

const options = new cast.framework.CastReceiverOptions();
// Sonst beendet der Chromecast die Seite nach einigen Minuten ohne Video.
options.disableIdleTimeout = true;
options.customNamespaces = { [CAST_NAMESPACE]: cast.framework.system.MessageType.JSON };
context.start(options);
