'use client';

import React from 'react';
import LegalDocument from './LegalDocument';
import { getPrivacyPolicy } from '@/lib/seedData.api';

export default function PrivacyPolicy() {
  return <LegalDocument title="Privacy Policy" fetchDocument={getPrivacyPolicy} />;
}
