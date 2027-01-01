import './style.css';
import './motion.css';
import { createRoot } from 'react-dom/client';
import { Component, type ReactNode } from 'react';
import { App } from './App';
import { startBack } from './back';
import { startMotion } from './motion';
import { soundState, startSound } from './sound';
startMotion(); startBack(); startSound(); if (location.hash === '#teste') (window as unknown as { __som: unknown }).__som = soundState;
class Guard extends Component<{ children: ReactNode }, { e: boolean }> {
  state = { e: false }; static getDerivedStateFromError() { return { e: true }; }
  render() { return this.state.e ? <div className="crash" role="alert"><h1>Algo quebrou</h1><p>Sua partida continua salva até o último mês encerrado.</p><button className="primary" onClick={() => location.reload()}>Voltar ao início</button></div> : this.props.children; }
}
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>);
