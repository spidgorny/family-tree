"use client";
import useSWR from "swr";
import { fetcher } from "../../../../lib/common/fetcher.tsx";
import { S3File } from "../../../../lib/S3Storage.ts";

/** Lists a person's uploaded photos from S3 (shared SWR cache key). */
export function useFiles(prefix: string) {
	const { data, error, isLoading, mutate } = useSWR<{ files: S3File[] }>(
		`/api/s3/${prefix}`,
		fetcher,
	);
	return { data: data?.files ?? [], error, isLoading, mutate };
}
