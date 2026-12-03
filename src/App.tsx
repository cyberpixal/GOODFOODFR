/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AdminAndShell';
import { AuthPage } from './components/AuthPage';
import { CustomerShell } from './components/CustomerViews';
import { GoodFoodProvider, useGoodFood } from './store/GoodFoodContext';

const GoodFoodRouter: React.FC = () => {
  const { me, toast } = useGoodFood();

  return (
    <>
      {!me ? <AuthPage /> : me.roleId === 1 ? <CustomerShell /> : <AppShell />}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <GoodFoodProvider>
      <GoodFoodRouter />
    </GoodFoodProvider>
  );
}
