import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import ItfdModule from './module';

export default function App() {
  return (
    <BrowserRouter>
      <ItfdModule basePath="" />
    </BrowserRouter>
  );
}
