export interface ILoginBodyRequest {
    email: string;
    password: string;
}

export interface IPutPasswordBodyRequest {
    currentPassword: string;
    newPassword: string;
}
