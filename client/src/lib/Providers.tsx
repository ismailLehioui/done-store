'use client';
import { store } from '@/redux/store';
import { Provider } from 'react-redux';
import StyledComponentsRegistry from './AntdRegistry'
import { useEffect } from 'react'
import { markAppHydrated } from './hydration'

const Providers = ({ children }: { children: React.ReactNode }) => {
    useEffect(markAppHydrated, [])
    return (
        <Provider store={store}>
            <StyledComponentsRegistry>
                {children}
            </StyledComponentsRegistry>
        </Provider>
    )
}

export default Providers