<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function coach(): HasOne
    {
        return $this->hasOne(Coach::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isCoach(): bool
    {
        return $this->role === 'coach';
    }

    /**
     * @return array<int>|null Null means unrestricted (admin).
     */
    public function allowedAgeGroupIds(): ?array
    {
        if ($this->isAdmin()) {
            return null;
        }

        if (! $this->coach || ! $this->coach->is_active) {
            return [];
        }

        return $this->coach->ageGroups()->pluck('age_groups.id')->all();
    }

    public function canAccessAgeGroup(int $ageGroupId): bool
    {
        $allowed = $this->allowedAgeGroupIds();

        return $allowed === null || in_array($ageGroupId, $allowed, true);
    }
}
