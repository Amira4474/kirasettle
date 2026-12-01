import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { UserFormValues } from './schemas'
import type { StaffUser } from './types'

const usersKey = ['tenant', 'users'] as const

export function useUsersQuery(search: string, page: number) {
  return useQuery({
    queryKey: [...usersKey, { search, page }],
    queryFn: async () => (await http.get<Paginated<StaffUser>>('/users', { params: { page, search: search || undefined } })).data,
    placeholderData: keepPreviousData,
  })
}

/** Create → the response includes the generated password (shown once). */
export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: UserFormValues) =>
      (await http.post<ResourceResponse<StaffUser> & { password: string }>('/users', values)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: { id: number; values: UserFormValues }) =>
      (await http.put<ResourceResponse<StaffUser>>(`/users/${id}`, values)).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (id: number) => (await http.post<ResourceResponse<{ password: string }>>(`/users/${id}/reset-password`)).data.data.password,
  })
}
