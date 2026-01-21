/**
 * Twenty CRM REST Client
 *
 * Infrastructure layer client for Twenty CRM REST API.
 * Handles REST operations for all Twenty CRM entities.
 */
/**
 * Twenty CRM REST Client implementation
 */
export class TwentyRESTClient {
    baseUrl;
    apiKey;
    logger;
    constructor(apiUrl, apiKey, logger) {
        this.baseUrl = `${apiUrl}/rest`;
        this.apiKey = apiKey;
        this.logger = logger;
        this.logger.info('Twenty REST client initialized', { baseUrl: this.baseUrl });
    }
    /**
     * Execute a GET request
     *
     * @param endpoint - API endpoint (e.g., '/people', '/companies/123')
     * @param params - Query parameters
     * @returns Response data or null on error
     */
    async get(endpoint, params) {
        try {
            const url = this.buildUrl(endpoint, params);
            this.logger.debug('Executing REST GET', { url, params });
            const response = await fetch(url, {
                method: 'GET',
                headers: this.getHeaders(),
            });
            return await this.handleResponse(response);
        }
        catch (error) {
            this.logger.error('REST GET failed', error instanceof Error ? error : new Error(String(error)), { endpoint, params });
            return null;
        }
    }
    /**
     * Execute a POST request
     *
     * @param endpoint - API endpoint
     * @param body - Request body
     * @returns Response data or null on error
     */
    async post(endpoint, body) {
        try {
            const url = this.buildUrl(endpoint);
            this.logger.debug('Executing REST POST', { url, body });
            const response = await fetch(url, {
                method: 'POST',
                headers: this.getHeaders(),
                body: body ? JSON.stringify(body) : undefined,
            });
            return await this.handleResponse(response);
        }
        catch (error) {
            this.logger.error('REST POST failed', error instanceof Error ? error : new Error(String(error)), { endpoint, body });
            return null;
        }
    }
    /**
     * Execute a PATCH request
     *
     * @param endpoint - API endpoint
     * @param body - Request body
     * @returns Response data or null on error
     */
    async patch(endpoint, body) {
        try {
            const url = this.buildUrl(endpoint);
            this.logger.debug('Executing REST PATCH', { url, body });
            const response = await fetch(url, {
                method: 'PATCH',
                headers: this.getHeaders(),
                body: body ? JSON.stringify(body) : undefined,
            });
            return await this.handleResponse(response);
        }
        catch (error) {
            this.logger.error('REST PATCH failed', error instanceof Error ? error : new Error(String(error)), { endpoint, body });
            return null;
        }
    }
    /**
     * Execute a DELETE request
     *
     * @param endpoint - API endpoint
     * @returns Response data or null on error
     */
    async delete(endpoint) {
        try {
            const url = this.buildUrl(endpoint);
            this.logger.debug('Executing REST DELETE', { url });
            const response = await fetch(url, {
                method: 'DELETE',
                headers: this.getHeaders(),
            });
            return await this.handleResponse(response);
        }
        catch (error) {
            this.logger.error('REST DELETE failed', error instanceof Error ? error : new Error(String(error)), { endpoint });
            return null;
        }
    }
    /**
     * Build full URL with query parameters
     */
    buildUrl(endpoint, params) {
        const url = new URL(endpoint, this.baseUrl);
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    url.searchParams.append(key, String(value));
                }
            });
        }
        return url.toString();
    }
    /**
     * Get standard headers for requests
     */
    getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
    }
    /**
     * Handle API response
     */
    async handleResponse(response) {
        if (!response.ok) {
            const errorText = await response.text();
            this.logger.error('REST API error response', new Error(`HTTP ${response.status}: ${response.statusText}`), { status: response.status, errorText });
            return null;
        }
        // Handle 204 No Content
        if (response.status === 204) {
            return {};
        }
        const data = await response.json();
        return data;
    }
}
/**
 * Factory function to create Twenty REST client
 *
 * @param logger - Logger instance
 * @returns Twenty REST client instance
 */
export function createTwentyRESTClient(logger) {
    const apiUrl = process.env.TWENTY_API_URL || 'https://api.twenty.com';
    const apiKey = process.env.TWENTY_API_KEY || '';
    if (!apiKey) {
        logger.error('TWENTY_API_KEY environment variable is not set', new Error('Missing API key'));
        throw new Error('TWENTY_API_KEY environment variable is required');
    }
    return new TwentyRESTClient(apiUrl, apiKey, logger);
}
