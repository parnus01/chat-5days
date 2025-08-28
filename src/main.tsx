import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {ApolloProvider} from "@apollo/client/react";
import {apollo} from "./lib/apollo.ts";

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ApolloProvider client={apollo}>
            <App/>
        </ApolloProvider>
    </StrictMode>,
)
