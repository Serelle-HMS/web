import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components';

export function useBookingProfileRedirect(needsProfile: boolean, returnTo: string) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const redirected = useRef(false);

  useEffect(() => {
    if (!needsProfile || redirected.current) return;
    redirected.current = true;
    showToast({ tone: 'info', title: 'Vui lòng tạo hồ sơ bệnh nhân trước khi đặt khám.' });
    void navigate('/ho-so', { replace: true, state: { returnTo } });
  }, [navigate, needsProfile, returnTo, showToast]);
}
