import React from 'react';
import { AppRouter } from './router';
import { SessionBootstrap } from '../modules/auth/components/SessionBootstrap';

export function App() {
  return (
    <SessionBootstrap>
      <AppRouter />
    </SessionBootstrap>
  );
}
