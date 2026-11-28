import { useEffect, useState } from 'react';

/**
 * Live "X天X时X分" countdown until trialEndsAt.
 * Returns '' when absent, '已过期' once past; refreshes every minute.
 */
export function useTrialCountdown(trialEndsAt: string | null | undefined): string {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!trialEndsAt) return;
    const update = () => {
      const diff = new Date(trialEndsAt).getTime() - Date.now();
      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setCountdown(`${days}天${hours}时${mins}分`);
      } else {
        setCountdown('已过期');
      }
    };
    update();
    const timer = setInterval(update, 60000); // Update every minute
    return () => clearInterval(timer);
  }, [trialEndsAt]);

  return countdown;
}
