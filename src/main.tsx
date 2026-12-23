import {WarriorTestContext, isLocalWarriorTest} from './localWarrior/context';
import { Warrior } from './localWarrior/Warrior';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';
import './storybook.css';
import './dialogs.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);
if (isLocalWarriorTest) {
  import('./localWarrior/TestMode').then(({TestMode}) => root.render(<TestMode><App /></TestMode>));
} else root.render(
  <React.StrictMode>
    <WarriorTestContext.Provider value={Warrior}><App /></WarriorTestContext.Provider>
  </React.StrictMode>
);
