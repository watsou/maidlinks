interface ExpressApp {
    use(...args: any[]): ExpressApp;
    get(path: string, handler: (req: any, res: any) => void): ExpressApp;
    listen(port: number, callback?: () => void): any;
}
declare const app: ExpressApp;
export default app;
//# sourceMappingURL=index.simple.d.ts.map