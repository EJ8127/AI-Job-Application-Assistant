'use client';

import React from 'react';
import LegalDocument from './LegalDocument';
import { getTermsOfService } from '@/lib/seedData.api';

export default function TermsOfService() {
  return <LegalDocument title="Terms of Service" fetchDocument={getTermsOfService} />;
}
