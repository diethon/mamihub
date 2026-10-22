import { useMutation } from '@tanstack/react-query';
import { marketplace } from '../api/marketplace.api';
import { useState } from 'react';
import type { PricingInput, PricingStage } from '../types/pricing';

export function usePricingSuggestion() {
  const [stage, setStage] = useState<PricingStage>('ANALYSIS');
  const mutation = useMutation({ mutationFn: (input: PricingInput) => {
    setStage('ANALYSIS');
    // This mutation only runs on an explicit Analyze click, never on keystrokes.
    return marketplace.pricingSuggestion(input, setStage, true);
  }, retry: false });
  return { ...mutation, stage };
}
