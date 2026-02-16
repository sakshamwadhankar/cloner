import React, { useMemo } from 'react';
import { withTheme } from 'styled-components';
import { HeaderWrapper } from './styles';
import ResetButton from 'devtoolApp/components/ResetButton';
import Button from 'devtoolApp/components/Button';
import { useStore } from 'devtoolApp/store';
import { INITIAL_STATE as UI_INITIAL_STATE } from 'devtoolApp/store/ui';
import { useAppSaveAllResource } from '../../hooks/useAppSaveAllResource';
import packageJson from '/package.json';

export const Header = (props) => {
  const { state } = useStore();
  const {
    ui: { status, isSaving },
  } = state;
  const { handleOnSave } = useAppSaveAllResource();

  const saveText = useMemo(() => {
    if (status !== UI_INITIAL_STATE.status) {
      return 'Processing...';
    }
    return isSaving ? `Saving...` : `Save Resources`;
  }, [status, isSaving]);

  return (
    <HeaderWrapper>
      <div>
        <span>All Resources Saver</span>
        <sup>v{packageJson?.version || 'DEV'}</sup>
      </div>
      <div style={{ display: 'flex', gap: '10px' }}>
        <Button onClick={handleOnSave} disabled={status !== UI_INITIAL_STATE.status || isSaving} color="primary">
          {saveText}
        </Button>
      </div>
    </HeaderWrapper>
  );
};

export default withTheme(Header);
