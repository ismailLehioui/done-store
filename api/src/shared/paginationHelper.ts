type IOption = {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: any
}

type IOptionResult = {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: any;
    skip?: number;
}

const calculatePagination = (option: IOption): IOptionResult => {
    // query strings are untrusted: page >= 1, 1 <= limit <= 100, sortOrder asc|desc
    const page = Math.max(1, Math.floor(Number(option.page)) || 1);
    const limit = Math.min(100, Math.max(1, Math.floor(Number(option.limit)) || 10));
    const skip = (page - 1) * limit;

    const sortBy = option.sortBy || 'createdAt';
    const sortOrder = option.sortOrder === 'asc' ? 'asc' : 'desc';
    return {
        page, limit, skip, sortBy, sortOrder
    }
}
export default calculatePagination;
/** Only sort on known columns: an unknown ?sortBy= would make Prisma throw (500). */
export const safeSortField = (sortBy: unknown, allowed: string[], fallback = 'createdAt'): string =>
    typeof sortBy === 'string' && allowed.includes(sortBy) ? sortBy : fallback;
