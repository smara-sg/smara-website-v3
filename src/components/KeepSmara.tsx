import { Smartphone } from 'lucide-react';

export default function KeepSmara() {
  return <details className="mb-8 rounded-2xl bg-mist p-5 text-sm text-ink">
    <summary className="flex cursor-pointer items-center gap-2 font-medium"><Smartphone size={19} strokeWidth={1.5} />Keep SMARA on your home screen</summary>
    <p className="mt-4 leading-relaxed text-mute">Open your collection like an app, wherever you need a moment of calm.</p>
    <ul className="mt-3 list-disc space-y-2 pl-5 text-mute">
      <li>iPhone / iPad: open in Safari, tap Share, then Add to Home Screen.</li>
      <li>Android: open your browser menu, then Install app or Add to Home screen.</li>
      <li>Computer: bookmark this page, or use your browser’s install option if available.</li>
    </ul>
    <p className="mt-4 text-mute">An internet connection is currently required to sign in and load your filters.</p>
  </details>;
}
