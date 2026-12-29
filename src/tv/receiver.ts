import { CAST_NAMESPACE, type NumberMessage } from '../cast/protocol';
import '../theme.css';

declare const cast: any;

const output = document.getElementById('value')!;
const hint = document.getElementById('hint')!;

const context = cast.framework.CastReceiverContext.getInstance();
context.addCustomMessageListener(CAST_NAMESPACE, (event: { data: NumberMessage }) => {
  if (event.data?.type !== 'number') return;
  output.textContent = String(event.data.value);
  hint.textContent = 'Vom Handy empfangen';
});

const options = new cast.framework.CastReceiverOptions();
// Sonst beendet der Chromecast die Seite nach einigen Minuten ohne Video.
options.disableIdleTimeout = true;
options.customNamespaces = { [CAST_NAMESPACE]: cast.framework.system.MessageType.JSON };
context.start(options);
