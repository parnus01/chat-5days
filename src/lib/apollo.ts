import {ApolloClient, InMemoryCache, HttpLink, ApolloLink} from "@apollo/client";

const httpLink = new HttpLink({
    uri: import.meta.env.VITE_GRAPHQL_URI
});


const authLink = new ApolloLink((operation, forward) => {
    operation.setContext(({headers = {}}) => ({headers: {...headers}}));
    return forward!(operation);
});

export const apollo = new ApolloClient({
    link: authLink.concat(httpLink),
    cache: new InMemoryCache({
        typePolicies: {
            Query: {
                fields: {},
            },
            Message: {keyFields: ["messageId"]},
        },
    }),
});