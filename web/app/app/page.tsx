import type { Metadata } from 'next';
import { Cockpit } from '../components/Cockpit';

export const metadata: Metadata = {
  title: 'App · PactFlow PK',
  description: 'Fund milestone escrows, audit GitHub pull requests, and release payments with Face ID.',
};

export default function AppPage() {
  return <Cockpit />;
}
